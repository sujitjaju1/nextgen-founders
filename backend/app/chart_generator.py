import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
import io
import base64

from app.report_parser import REFERENCE_RANGES, CATEGORIES

COLORS = {
    'prev':   '#888780',
    'curr':   '#1D9E75',
    'danger': '#D85A30',
    'bg':     '#FAFAFA',
    'grid':   '#E8E8E8',
}

def fig_to_base64(fig):
    buf = io.BytesIO()
    fig.savefig(buf, format='png', dpi=150, bbox_inches='tight',
                facecolor=fig.get_facecolor())
    buf.seek(0)
    encoded = base64.b64encode(buf.read()).decode('utf-8')
    plt.close(fig)
    return encoded

def make_bar_chart(comparison_data, category, date1, date2):
    tests = [
        row for row in comparison_data
        if row['category'] == category
        and (row['value1'] is not None or row['value2'] is not None)
    ]
    if not tests:
        return None

    labels = [t['test'] for t in tests]
    vals1  = [t['value1'] or 0 for t in tests]
    vals2  = [t['value2'] or 0 for t in tests]
    x = np.arange(len(labels))

    fig, ax = plt.subplots(figsize=(max(8, len(labels) * 1.4), 5))
    fig.patch.set_facecolor(COLORS['bg'])
    ax.set_facecolor(COLORS['bg'])

    bars1 = ax.bar(x - 0.2, vals1, 0.35, label=date1,
                   color=COLORS['prev'], alpha=0.85, zorder=3)
    bars2 = ax.bar(x + 0.2, vals2, 0.35, label=date2,
                   color=COLORS['curr'], alpha=0.85, zorder=3)

    for i, test in enumerate(tests):
        if test['ref_high']:
            ax.hlines(test['ref_high'], i - 0.45, i + 0.45,
                      colors=COLORS['danger'], linewidths=1,
                      linestyles='--', zorder=4, alpha=0.7)

    for bar in bars1:
        h = bar.get_height()
        if h > 0:
            ax.text(bar.get_x() + bar.get_width() / 2, h + 0.5,
                    f'{h:.1f}', ha='center', va='bottom', fontsize=8, color='#555')
    for bar in bars2:
        h = bar.get_height()
        if h > 0:
            ax.text(bar.get_x() + bar.get_width() / 2, h + 0.5,
                    f'{h:.1f}', ha='center', va='bottom', fontsize=8, color='#1D9E75')

    ax.set_xticks(x)
    ax.set_xticklabels(labels, rotation=20, ha='right', fontsize=10)
    ax.set_title(f'{category} Comparison', fontsize=13, pad=12,
                 fontweight='normal', color='#333')
    ax.spines[['top', 'right']].set_visible(False)
    ax.spines[['left', 'bottom']].set_color('#DDD')
    ax.grid(axis='y', color=COLORS['grid'], zorder=0)
    ax.tick_params(colors='#666')

    ref_patch = mpatches.Patch(facecolor='none', edgecolor=COLORS['danger'],
                                linestyle='--', label='Reference limit')
    ax.legend(handles=[
        mpatches.Patch(color=COLORS['prev'], label=date1),
        mpatches.Patch(color=COLORS['curr'], label=date2),
        ref_patch,
    ], fontsize=9, framealpha=0.5)

    plt.tight_layout()
    return fig_to_base64(fig)

def generate_all_charts(comparison_result):
    charts = {}
    for category in CATEGORIES:
        chart = make_bar_chart(
            comparison_result['comparison'],
            category,
            comparison_result['date1'],
            comparison_result['date2'],
        )
        if chart:
            charts[category] = chart
    return charts
